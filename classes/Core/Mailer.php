<?php

namespace Techimium\SoloBooking\Core;

use InvalidArgumentException;

abstract class Mailer
{
    protected $to;
    protected $subject;
    protected $headers = [];
    protected $attachments = [];
    protected $data = [];

    protected $is_plain_text = false;

    public function to($email)
    {
        $this->to = $email;
        return $this;
    }

    public function subject($subject)
    {
        $this->subject = $subject;
        return $this;
    }

    public function with(array $data)
    {
        $this->data = $data;
        return $this;
    }

    public function attach($path)
    {
        $this->attachments[] = $path;
        return $this;
    }

    public function header($header)
    {
        $this->headers[] = $header;
        return $this;
    }

    public function plain_text()
    {
        $this->is_plain_text = true;

        return $this;
    }

    public function html()
    {
        $this->is_plain_text = false;

        return $this;
    }

    public function send()
    {
        if ($this->is_plain_text) {
            $this->header('Content-Type: text/plain');
        } else {
            $this->header('Content-Type: text/html; charset=UTF-8');
        }

        if (empty($this->to)) {
            throw new InvalidArgumentException(__('Recipient email (to) is required.', 'crowdfunding'));
        }

        if (empty($this->subject)) {
            throw new InvalidArgumentException(__('Email subject is required.', 'crowdfunding'));
        }

        if (empty($this->body())) {
            throw new InvalidArgumentException(__('Email body content is empty.', 'crowdfunding'));
        }
        return wp_mail(
            $this->to,
            $this->subject,
            $this->body(),
            $this->headers,
            $this->attachments
        );
    }

    abstract protected function view();

    protected function body()
    {
        return View::render($this->view(), $this->data);
    }
}
